#!/usr/bin/env python

import json
import sys

from Hattrick.Parsers import XMLParser


def run(filename='res/staff/foxtrick.json'):
    with open(filename, encoding='utf-8') as file:
        staff = json.load(file)

    staff['list'].sort(key=lambda person: int(person['id']))

    with open(filename, 'w', encoding='utf-8', newline='\n') as file:
        file.write(XMLParser.python_to_json(staff))


if __name__ == '__main__':
    run(*sys.argv[1:])
